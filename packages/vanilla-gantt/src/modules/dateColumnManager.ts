import type { Dayjs, ManipulateType } from "dayjs";
import dayjs from "dayjs";
import CurDateSelect from "../components/curDateSelect";
import DateColumn from "../components/dateColumn";
import RangeSelect from "../components/rangeSelect";
import BaseModule from "./_baseModule";

type DateRangeType = "week" | "month" | "year";
type RangeConfigType = {
  key: DateRangeType;
  name: string;
  unit: ManipulateType;
  scrollWidth: number;
  columnWidth: number;
};

export default class DateColumnManager extends BaseModule {
  public columnList: DateColumn[] = [];
  public range: DateRangeType = "week";
  public rangeConfig: Record<DateRangeType, RangeConfigType> = {
    week: { key: "week", name: "周", unit: "day", scrollWidth: 12000, columnWidth: 100 },
    month: { key: "month", name: "月", unit: "day", scrollWidth: 5760, columnWidth: 38 },
    year: { key: "year", name: "年", unit: "month", scrollWidth: 7680, columnWidth: 50 },
  };

  public get columnUnit(): ManipulateType {
    return this.rangeConfig[this.range].unit;
  }

  public get columnWidth() {
    return this.rangeConfig[this.range].columnWidth;
  }

  public get scrollWidth() {
    return this.rangeConfig[this.range].scrollWidth;
  }

  public setRange(key: DateRangeType) {
    this.range = key;
    this.moduleInstances.Event.handleMoveX(this.getTodayLineScrollOffSet(), true);
  }

  public getTodayLineScrollOffSet() {
    const { Render, Draw } = this.moduleInstances;
    return Render.leftPanelStyle.width + this.scrollWidth / 2 - (Draw.canvasWidth - Render.leftPanelStyle.width) / 2;
  }

  public getDateOffset(day: Dayjs) {
    const todayOffset = this.getTodayLineScrollOffSet();
    const today = dayjs();
    const diff = today.startOf(this.columnUnit).diff(day.startOf(this.columnUnit), this.columnUnit);
    return todayOffset + diff * this.columnWidth * -1;
  }

  public offsetToX(offset: number) {
    const { Render, Draw } = this.moduleInstances;
    const todayLineX = Render.leftPanelStyle.width + (Draw.canvasWidth - Render.leftPanelStyle.width) / 2;
    const todayLineOffset = this.getTodayLineScrollOffSet();
    const todayLineOffsetByCenter = todayLineOffset - Render.scrollDistance.left;
    const diffOffset = offset + todayLineOffsetByCenter - todayLineOffset;
    return todayLineX + diffOffset;
  }

  public xToDay(x: number) {
    const todayLineX = this.offsetToX(this.getTodayLineScrollOffSet());
    const diff = x - todayLineX;
    const diffColumnCount = Math.round(diff / this.columnWidth);
    return dayjs().add(diffColumnCount, this.columnUnit);
  }

  public renderHead() {
    const { Draw, Render } = this.moduleInstances;
    Draw.save();
    Draw.fillRect(Render.leftPanelStyle.width + 1, 0, Draw.canvasWidth - Render.leftPanelStyle.width, 80, Draw.style.head.backgroundColor);
    Draw.line(
      [
        [Render.leftPanelStyle.width, 40],
        [Draw.canvasWidth, 40],
      ],
      Draw.style.borderColor,
    );
    Draw.line(
      [
        [Render.leftPanelStyle.width, 80],
        [Draw.canvasWidth, 80],
      ],
      Draw.style.borderColor,
    );
    this.columnList.forEach((column) => column.renderHead(Draw));

    const toolBoxPosition = { width: 230, height: 39, y: 0, x: Draw.canvasWidth - 230 };
    Draw.fillRect(toolBoxPosition.x, toolBoxPosition.y, toolBoxPosition.width, toolBoxPosition.height, Draw.style.head.backgroundColor);
    Draw.line(
      [
        [Draw.canvasWidth - 80, 10],
        [Draw.canvasWidth - 80, 30],
      ],
      Draw.style.borderColor,
    );

    let startX = toolBoxPosition.x + 15;
    Object.values(this.rangeConfig).forEach((range) => {
      const rangeSelect = new RangeSelect({ width: 25, height: 25, y: 7, x: startX }, this.moduleInstances, range);
      rangeSelect.render();
      startX += 45;
    });

    const curDateSelect = new CurDateSelect({ width: 40, height: 25, y: 7, x: Draw.canvasWidth - 60 }, this.moduleInstances);
    curDateSelect.render();
    Draw.restore();
  }

  public renderColumns() {
    const { Draw, Render } = this.moduleInstances;
    const currentColumnOffsetX = Render.leftPanelStyle.width + this.scrollWidth / 2 - this.columnWidth / 2;
    const offset = currentColumnOffsetX - Render.scrollDistance.left;
    const startIndex = Math.floor(offset / this.columnWidth) * -1 - 1;
    const columnCount = Math.ceil((Draw.canvasWidth - Render.leftPanelStyle.width) / this.columnWidth) + 1;
    const columns: DateColumn[] = [];

    for (let index = 0; index < columnCount; index += 1) {
      const curIndex = startIndex + index;
      const position = {
        width: this.columnWidth,
        height: Draw.canvasHeight - 40,
        y: 40,
        x: currentColumnOffsetX + this.columnWidth * curIndex - Render.scrollDistance.left + Render.leftPanelStyle.width,
      };
      columns.push(new DateColumn(position, this.moduleInstances, curIndex));
    }

    this.columnList = columns;
    columns.forEach((column) => column.renderBox());
  }
}
